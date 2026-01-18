import axios from "axios";
import { server,getAllEventsEndpoint,getAllEventsByShopEndpoint,createEventsByShopEndpoint,deleteEventsByShopEndpoint } from "../../server";

export const createevent = (eventData) => async (dispatch) => {
  try {
    dispatch({ type: "eventCreateRequest" });

    const { data } = await axios.post(
      createEventsByShopEndpoint,
      eventData,
      { withCredentials: true }
    );

    dispatch({
      type: "eventCreateSuccess",
      payload: data.event,
    });
  } catch (error) {
    dispatch({
      type: "eventCreateFail",
      payload:
        error.response?.data?.message ||
        error.message ||
        "Something went wrong",
    });
  }
};

// get All Events of a shop
export const getAllEventsShop = (id) => async (dispatch) => {
    try {
      dispatch({
        type: "getAlleventsShopRequest",
      });
  
      const { data } = await axios.get(
        `${getAllEventsByShopEndpoint}/${id}`
      );
      dispatch({
        type: "getAlleventsShopSuccess",
        payload: data.events,
      });
    } catch (error) {
      dispatch({
        type: "getAlleventsShopFailed",
        payload: error.response.data.message,
      });
    }
  };
  // delete Events of a shop
export const deleteEvent = (id) => async (dispatch) => {
    //const sellerToken = localStorage.getItem("seller_token");
    try {
      dispatch({
        type: "deleteeventRequest",
      });
      const { data } = await axios.delete(
        `${deleteEventsByShopEndpoint}/${id}`,
        { withCredentials: true }
      );
  
      dispatch({
        type: "deleteeventSuccess",
        payload: data.message,
      });
    } catch (error) {
      dispatch({
        type: "deleteeventFailed",
        payload: error.response.data.message,
      });
    }
  };
  // get all events
export const getAllEvents = () => async (dispatch) => {
  try {
    dispatch({
      type: 'getAlleventsRequest',
    });

    const { data } = await axios.get(`${getAllEventsEndpoint}`);
    dispatch({
      type: 'getAlleventsSuccess',
      payload: data.events,
    });
  } catch (error) {
    dispatch({
      type: 'getAlleventsFailed',
      payload: error.response.data.message,
    });
  }
};
